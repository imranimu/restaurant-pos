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
    public function orders(Request $request): JsonResponse
    {
        $profile = $this->profile($request);

        $assignments = DeliveryAssignment::where('delivery_man_id', $profile->id)
            ->with(['order.items.options', 'order.restaurant:id,name,slug,address,postcode'])
            ->latest('assigned_at')
            ->paginate(30);

        return response()->json(['data' => $assignments]);
    }

    public function updateStatus(Request $request, Order $order): JsonResponse
    {
        $profile = $this->profile($request);
        $data = $request->validate([
            'status' => ['required', Rule::in(['picked_up', 'on_its_way', 'delivered'])],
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

        return response()->json([
            'data' => $assignment->fresh()->load(['order.items.options']),
        ]);
    }

    private function profile(Request $request)
    {
        $profile = $request->user()->deliveryManProfile;
        abort_unless($request->user()->role === 'delivery_man' && $profile, 403, 'Delivery man access only.');

        return $profile;
    }
}
