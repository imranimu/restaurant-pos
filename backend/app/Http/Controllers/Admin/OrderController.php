<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Admin\Concerns\ScopesRestaurants;
use App\Http\Controllers\Controller;
use App\Models\DeliveryAssignment;
use App\Models\DeliveryMan;
use App\Models\Order;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class OrderController extends Controller
{
    use ScopesRestaurants;

    /** Date-wise history; always opens on today unless a date is chosen. */
    public function index(Request $request)
    {
        $date = $request->validate(['date' => ['nullable', 'date_format:Y-m-d']])['date']
            ?? now()->toDateString();

        $query = $this->scopeRestaurants($request, Order::query()->whereDate('placed_at', $date));

        $summary = [
            'date' => $date,
            'orders' => (clone $query)->count(),
            'sales' => (float) (clone $query)->where('status', '!=', 'cancelled')->sum('total'),
            'delivery' => (clone $query)->where('type', 'delivery')->count(),
            'pickup' => (clone $query)->where('type', 'pickup')->count(),
        ];

        $orders = $query->with(['restaurant:id,name', 'items', 'deliveryMan.user:id,name'])
            ->latest('placed_at')->paginate(30)->withQueryString();

        return view('admin.orders.index', compact('orders', 'summary', 'date'));
    }

    public function show(Request $request, Order $order)
    {
        $this->assertRestaurantAccess($request, $order->restaurant_id);
        $order->load(['items.options', 'statusHistory.changedBy:id,name', 'payments', 'restaurant', 'deliveryMan.user']);

        $deliveryMen = DeliveryMan::where('restaurant_id', $order->restaurant_id)
            ->where('status', 'active')
            ->with('user:id,name,phone')
            ->get();

        return view('admin.orders.show', compact('order', 'deliveryMen'));
    }

    public function updateStatus(Request $request, Order $order)
    {
        $this->assertRestaurantAccess($request, $order->restaurant_id);
        $data = $request->validate([
            'status' => ['required', Rule::in(Order::STATUSES)],
        ]);

        $order->recordStatus($data['status'], $request->user()->id, 'Updated in admin panel');

        return back()->with('success', 'Order status updated.');
    }

    public function assignDeliveryMan(Request $request, Order $order)
    {
        $this->assertRestaurantAccess($request, $order->restaurant_id);
        $data = $request->validate([
            'delivery_man_id' => ['required', 'integer', 'exists:delivery_men,id'],
        ]);

        $deliveryMan = DeliveryMan::findOrFail($data['delivery_man_id']);
        abort_unless($deliveryMan->restaurant_id === $order->restaurant_id, 422,
            'Delivery man belongs to another restaurant.');

        DeliveryAssignment::where('order_id', $order->id)
            ->whereNotIn('status', ['delivered', 'cancelled'])
            ->update(['status' => 'cancelled']);

        DeliveryAssignment::create([
            'order_id' => $order->id,
            'restaurant_id' => $order->restaurant_id,
            'delivery_man_id' => $deliveryMan->id,
            'status' => 'assigned',
            'assigned_at' => now(),
        ]);
        $order->update(['delivery_man_id' => $deliveryMan->id]);

        return back()->with('success', 'Delivery man assigned.');
    }
}
