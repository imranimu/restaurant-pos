<table>
    <thead>
    <tr>
        <th>Order</th><th>Time</th><th>Customer</th><th>Type</th>
        <th>Status</th><th>Payment</th><th class="right">Total</th>
    </tr>
    </thead>
    <tbody>
    @forelse ($orders as $order)
        <tr>
            <td><a href="{{ route('admin.orders.show', $order) }}">{{ $order->order_number }}</a>
                <div class="muted">{{ $order->restaurant->name ?? '' }}</div></td>
            <td>{{ $order->placed_at?->format('d M, H:i') }}</td>
            <td>{{ $order->customer_name }}<div class="muted">{{ $order->customer_phone }}</div></td>
            <td>{{ ucfirst($order->type) }}</td>
            <td><span class="badge">{{ str_replace('_', ' ', $order->status) }}</span></td>
            <td>{{ $order->payment_method }} · {{ str_replace('_', ' ', $order->payment_status) }}</td>
            <td class="right">£{{ number_format((float) $order->total, 2) }}</td>
        </tr>
    @empty
        <tr><td colspan="7" class="muted">No orders for this date.</td></tr>
    @endforelse
    </tbody>
</table>
