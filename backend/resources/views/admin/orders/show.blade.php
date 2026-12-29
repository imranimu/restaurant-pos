@extends('admin.layout')

@section('title', 'Order '.$order->order_number)

@section('content')
    <h1>{{ $order->order_number }}</h1>
    <p class="sub">
        {{ $order->restaurant->name }} · {{ $order->placed_at?->format('d M Y, H:i') }} ·
        {{ ucfirst($order->type) }} · <span class="badge">{{ str_replace('_', ' ', $order->status) }}</span>
    </p>

    <div class="cards">
        <div class="card"><div class="lbl">Customer</div>
            <div>{{ $order->customer_name }}</div>
            <div class="muted">{{ $order->customer_phone }}<br>{{ $order->customer_email }}</div></div>
        <div class="card"><div class="lbl">Address</div>
            <div>{{ $order->address ?: 'Pickup' }}</div>
            <div class="muted">{{ $order->postcode }}</div></div>
        <div class="card"><div class="lbl">Payment</div>
            <div>{{ ucfirst($order->payment_method) }} · {{ str_replace('_', ' ', $order->payment_status) }}</div>
            @foreach ($order->payments as $payment)
                <div class="muted">{{ $payment->brand }} •••• {{ $payment->last4 }} — £{{ number_format((float) $payment->amount, 2) }}</div>
            @endforeach</div>
        <div class="card"><div class="lbl">Delivery man</div>
            <div>{{ $order->deliveryMan?->user?->name ?? 'Not assigned' }}</div>
            <div class="muted">{{ $order->deliveryMan?->user?->phone }}</div></div>
    </div>

    <h2>Items</h2>
    <table>
        <thead><tr><th>Item</th><th>Options</th><th>Qty</th><th class="right">Unit</th><th class="right">Line total</th></tr></thead>
        <tbody>
        @foreach ($order->items as $item)
            <tr>
                <td>{{ $item->name_snapshot }}
                    @if ($item->note)<div class="muted">Note: {{ $item->note }}</div>@endif</td>
                <td>
                    @foreach ($item->options as $option)
                        <div>{{ $option->group_name }}: {{ $option->option_name }}
                            @if ((float) $option->price_delta != 0)
                                (+£{{ number_format((float) $option->price_delta, 2) }})
                            @endif
                        </div>
                    @endforeach
                </td>
                <td>{{ $item->quantity }}</td>
                <td class="right">£{{ number_format((float) $item->unit_price, 2) }}</td>
                <td class="right">£{{ number_format((float) $item->line_total, 2) }}</td>
            </tr>
        @endforeach
        </tbody>
    </table>

    <table class="mt" style="max-width:420px;margin-left:auto">
        <tr><td>Subtotal</td><td class="right">£{{ number_format((float) $order->subtotal, 2) }}</td></tr>
        <tr><td>Discount @if($order->offer_code)({{ $order->offer_code }})@endif</td>
            <td class="right">−£{{ number_format((float) $order->discount, 2) }}</td></tr>
        <tr><td>Delivery fee</td><td class="right">£{{ number_format((float) $order->delivery_fee, 2) }}</td></tr>
        <tr><td><strong>Total</strong></td><td class="right"><strong>£{{ number_format((float) $order->total, 2) }}</strong></td></tr>
    </table>

    @if ($order->notes)
        <p class="mt"><strong>Order notes:</strong> {{ $order->notes }}</p>
    @endif

    <div class="row mt">
        <form method="POST" action="{{ route('admin.orders.status', $order) }}">
            @csrf
            <label for="status">Update status</label>
            <select id="status" name="status">
                @foreach (\App\Models\Order::STATUSES as $status)
                    <option value="{{ $status }}" @selected($order->status === $status)>
                        {{ ucfirst(str_replace('_', ' ', $status)) }}
                    </option>
                @endforeach
            </select>
            <button class="btn" type="submit">Save status</button>
        </form>

        <form method="POST" action="{{ route('admin.orders.assign', $order) }}">
            @csrf
            <label for="delivery_man_id">Assign delivery man</label>
            <select id="delivery_man_id" name="delivery_man_id" required>
                <option value="">Choose…</option>
                @foreach ($deliveryMen as $man)
                    <option value="{{ $man->id }}" @selected($order->delivery_man_id === $man->id)>
                        {{ $man->user->name }} ({{ $man->user->phone }})
                    </option>
                @endforeach
            </select>
            <button class="btn gold" type="submit">Assign</button>
        </form>
    </div>

    <h2 class="mt">Status history</h2>
    <table>
        <thead><tr><th>When</th><th>From</th><th>To</th><th>By</th><th>Note</th></tr></thead>
        <tbody>
        @foreach ($order->statusHistory as $history)
            <tr>
                <td>{{ $history->created_at->format('d M, H:i') }}</td>
                <td>{{ $history->from_status ?: '—' }}</td>
                <td>{{ $history->to_status }}</td>
                <td>{{ $history->changedBy?->name ?? 'System' }}</td>
                <td>{{ $history->note }}</td>
            </tr>
        @endforeach
        </tbody>
    </table>
@endsection
