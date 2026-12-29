<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\Restaurant;
use App\Services\OrderService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class OrderController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $orders = Order::where('customer_id', $request->user()->id)
            ->with(['items.options', 'restaurant:id,name,slug'])
            ->latest('placed_at')
            ->paginate(20);

        return response()->json(['data' => $orders]);
    }

    public function store(Request $request, OrderService $orders): JsonResponse
    {
        $data = $request->validate([
            'restaurant_id' => ['required', 'integer', 'exists:restaurants,id'],
            'type' => ['required', Rule::in(['delivery', 'pickup'])],
            'payment_method' => ['required', Rule::in(['card', 'cash'])],
            'customer_name' => ['required', 'string', 'max:255'],
            'customer_phone' => ['required', 'string', 'max:30'],
            'customer_email' => ['nullable', 'email', 'max:255'],
            'address' => ['required_if:type,delivery', 'nullable', 'string', 'max:1000'],
            'postcode' => ['required_if:type,delivery', 'nullable', 'string', 'max:20'],
            'notes' => ['nullable', 'string', 'max:1000'],
            'offer_code' => ['nullable', 'string', 'max:50'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.menu_item_id' => ['nullable', 'integer'],
            'items.*.set_meal_id' => ['nullable', 'integer'],
            'items.*.quantity' => ['required', 'integer', 'min:1', 'max:50'],
            'items.*.option_ids' => ['nullable', 'array'],
            'items.*.option_ids.*' => ['integer'],
            'items.*.choice_ids' => ['nullable', 'array'],
            'items.*.choice_ids.*' => ['integer'],
            'items.*.note' => ['nullable', 'string', 'max:500'],
        ]);

        foreach ($data['items'] as $i => $line) {
            if (empty($line['menu_item_id']) && empty($line['set_meal_id'])) {
                return response()->json([
                    'message' => 'Each item needs a menu_item_id or set_meal_id.',
                    'errors' => ["items.$i" => ['Each item needs a menu_item_id or set_meal_id.']],
                ], 422);
            }
        }

        $restaurant = Restaurant::where('is_active', true)->findOrFail($data['restaurant_id']);
        $order = $orders->create($restaurant, $request->user(), $data);

        return response()->json(['data' => $order], 201);
    }

    public function show(Request $request, Order $order): JsonResponse
    {
        abort_unless($order->customer_id === $request->user()->id, 403);
        $order->load(['items.options', 'statusHistory', 'restaurant:id,name,slug', 'payments']);

        return response()->json(['data' => $order]);
    }

    /**
     * Demo card confirmation. Only brand + last4 are accepted and stored.
     * Never accept a full card number or CVC here; Stripe is a later phase.
     */
    public function payDemo(Request $request, Order $order): JsonResponse
    {
        abort_unless($order->customer_id === $request->user()->id, 403);

        $data = $request->validate([
            'brand' => ['required', 'string', 'max:30'],
            'last4' => ['required', 'string', 'regex:/^\d{4}$/'],
        ]);

        if ($order->payment_status === 'paid') {
            return response()->json(['data' => $order->load('payments')]);
        }

        $order->payments()->create([
            'restaurant_id' => $order->restaurant_id,
            'provider' => 'demo',
            'method' => 'card',
            'status' => 'paid',
            'amount' => $order->total,
            'currency' => 'GBP',
            'brand' => $data['brand'],
            'last4' => $data['last4'],
            'transaction_ref' => 'demo_'.strtolower(str()->random(16)),
            'paid_at' => now(),
        ]);
        $order->update(['payment_method' => 'card', 'payment_status' => 'paid']);

        return response()->json(['data' => $order->fresh()->load(['items.options', 'payments'])]);
    }
}
