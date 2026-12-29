<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\DeliveryAssignment;
use App\Models\Order;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class DeliveryController extends Controller
{
    /** Rider profile: user, delivery profile and restaurant. */
    public function me(Request $request): JsonResponse
    {
        $profile = $this->profile($request);

        return response()->json(['data' => $this->profilePayload($request, $profile)]);
    }

    /** Online/offline toggle used by the delivery app home screen. */
    public function updateAvailability(Request $request): JsonResponse
    {
        $profile = $this->profile($request);
        $data = $request->validate([
            'is_available' => ['required', 'boolean'],
        ]);

        $profile->update(['is_available' => $data['is_available']]);

        return response()->json(['data' => $this->profilePayload($request, $profile->fresh())]);
    }

    public function orders(Request $request): JsonResponse
    {
        $profile = $this->profile($request);

        $assignments = DeliveryAssignment::where('delivery_man_id', $profile->id)
            ->whereNotIn('status', ['delivered', 'cancelled'])
            ->with(['order.items.options', 'order.restaurant:id,name,slug,phone,address,postcode'])
            ->latest('assigned_at')
            ->paginate(30);

        // Additive: cash_to_collect on each nested order for the rider UI.
        $assignments->getCollection()->each(function ($assignment) {
            if ($assignment->order) {
                $assignment->order->setAttribute('cash_to_collect', $assignment->order->cashToCollect());
            }
        });

        return response()->json(['data' => $assignments]);
    }

    /** Full detail for one order assigned to me (active or delivered). */
    public function show(Request $request, Order $order): JsonResponse
    {
        $profile = $this->profile($request);
        $assignment = $this->assignmentFor($profile->id, $order->id);
        abort_unless($assignment, 403, 'This order is not assigned to you.');

        return response()->json(['data' => $this->detailPayload($assignment)]);
    }

    public function updateStatus(Request $request, Order $order): JsonResponse
    {
        $profile = $this->profile($request);
        $data = $request->validate([
            'status' => ['required', Rule::in(['picked_up', 'on_its_way', 'delivered'])],
            // Rider confirms cash was collected at the door (COD orders).
            'cash_collected' => ['nullable', 'boolean'],
        ]);

        $assignment = DeliveryAssignment::where('order_id', $order->id)
            ->where('delivery_man_id', $profile->id)
            ->whereNotIn('status', ['delivered', 'cancelled'])
            ->latest()
            ->first();

        abort_unless($assignment, 403, 'This order is not assigned to you.');

        $assignment->status = $data['status'];
        if ($data['status'] === 'picked_up') {
            $assignment->picked_up_at = now();
        }
        if ($data['status'] === 'delivered') {
            $assignment->delivered_at = now();
        }
        $assignment->save();

        $orderStatus = $data['status'] === 'picked_up' ? 'on_its_way' : $data['status'];
        if ($order->status !== $orderStatus) {
            $order->recordStatus($orderStatus, $request->user()->id, 'Updated by delivery man');
        }

        if (! empty($data['cash_collected'])) {
            $this->markCashCollected($order->fresh());
        }

        return response()->json([
            'data' => $assignment->fresh()->load(['order.items.options']),
        ]);
    }

    /** Mark cash collected for a cash-on-delivery order assigned to me. */
    public function cashCollected(Request $request, Order $order): JsonResponse
    {
        $profile = $this->profile($request);
        $assignment = $this->assignmentFor($profile->id, $order->id);
        abort_unless($assignment, 403, 'This order is not assigned to you.');
        abort_unless($order->payment_method === 'cash', 422, 'This order is not cash on delivery.');

        $this->markCashCollected($order);

        return response()->json(['data' => $this->detailPayload($assignment->fresh())]);
    }

    /**
     * Date-wise delivery history for the rider. Defaults to today.
     * Summary: deliveries completed that day, cash collected that day, and
     * the order delivery-fee total for those deliveries. NOTE: delivery_fees
     * is the fee charged on the orders, not a rider wage/earning rule.
     */
    public function history(Request $request): JsonResponse
    {
        $profile = $this->profile($request);
        $date = $request->validate([
            'date' => ['nullable', 'date_format:Y-m-d'],
        ])['date'] ?? now()->toDateString();

        $delivered = DeliveryAssignment::where('delivery_man_id', $profile->id)
            ->where('status', 'delivered')
            ->whereDate('delivered_at', $date)
            ->with(['order.items.options', 'order.restaurant:id,name,slug,phone,address,postcode'])
            ->latest('delivered_at')
            ->get();

        $delivered->each(function ($assignment) {
            if ($assignment->order) {
                $assignment->order->setAttribute('cash_to_collect', $assignment->order->cashToCollect());
            }
        });

        // Cash collected that day across my assigned orders (usually the
        // same orders as delivered that day, but collected-at is the truth).
        $cashCollected = (float) Order::whereIn('id', DeliveryAssignment::where('delivery_man_id', $profile->id)->select('order_id'))
            ->whereDate('cash_collected_at', $date)
            ->sum('total');

        $summary = [
            'date' => $date,
            'deliveries' => $delivered->count(),
            'cash_collected' => round($cashCollected, 2),
            'delivery_fees' => round((float) $delivered->sum(fn ($a) => (float) ($a->order->delivery_fee ?? 0)), 2),
            'active' => DeliveryAssignment::where('delivery_man_id', $profile->id)
                ->whereNotIn('status', ['delivered', 'cancelled'])->count(),
        ];

        return response()->json([
            'data' => [
                'summary' => $summary,
                'assignments' => $delivered,
            ],
        ]);
    }

    private function markCashCollected(Order $order): void
    {
        if ($order->payment_method !== 'cash' || $order->cash_collected_at) {
            return;
        }

        $order->update([
            'cash_collected_at' => now(),
            'payment_status' => 'paid',
        ]);

        $order->payments()->create([
            'restaurant_id' => $order->restaurant_id,
            'provider' => 'cash',
            'method' => 'cash',
            'status' => 'paid',
            'amount' => $order->total,
            'currency' => 'GBP',
            'paid_at' => now(),
            'meta' => ['collected_by' => 'delivery_man'],
        ]);
    }

    private function assignmentFor(int $deliveryManId, int $orderId): ?DeliveryAssignment
    {
        return DeliveryAssignment::where('order_id', $orderId)
            ->where('delivery_man_id', $deliveryManId)
            ->where('status', '!=', 'cancelled')
            ->latest()
            ->first();
    }

    private function detailPayload(DeliveryAssignment $assignment): array
    {
        $assignment->loadMissing([
            'order.items.options',
            'order.statusHistory',
            'order.payments',
            'order.restaurant:id,name,slug,phone,address,postcode',
        ]);
        $order = $assignment->order;
        $order->setAttribute('cash_to_collect', $order->cashToCollect());

        return [
            'assignment' => [
                'id' => $assignment->id,
                'status' => $assignment->status,
                'assigned_at' => $assignment->assigned_at,
                'picked_up_at' => $assignment->picked_up_at,
                'delivered_at' => $assignment->delivered_at,
            ],
            'order' => $order,
        ];
    }

    private function profilePayload(Request $request, $profile): array
    {
        $profile->loadMissing('restaurant:id,name,slug,phone,address,postcode');
        $user = $request->user();

        return [
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'phone' => $user->phone,
                'role' => $user->role,
            ],
            'delivery_man' => [
                'id' => $profile->id,
                'vehicle' => $profile->vehicle,
                'is_available' => (bool) $profile->is_available,
                'status' => $profile->status,
            ],
            'restaurant' => $profile->restaurant,
        ];
    }

    private function profile(Request $request)
    {
        $profile = $request->user()->deliveryManProfile;
        abort_unless($request->user()->role === 'delivery_man' && $profile, 403, 'Delivery man access only.');

        return $profile;
    }
}
