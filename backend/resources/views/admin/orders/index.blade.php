@extends('admin.layout')

@section('title', 'Orders')

@section('content')
    <h1>Order History</h1>
    <p class="sub">Showing {{ \Illuminate\Support\Carbon::parse($date)->format('l, d F Y') }} — this page always opens on today.</p>

    <form method="GET" action="{{ route('admin.orders.index') }}" class="row">
        <div>
            <label for="date">Date</label>
            <input id="date" name="date" type="date" value="{{ $date }}">
        </div>
        <button class="btn" type="submit">View date</button>
        <a class="btn ghost" href="{{ route('admin.orders.index') }}">Today</a>
    </form>

    <div class="cards">
        <div class="card"><div class="num">{{ $summary['orders'] }}</div><div class="lbl">Orders</div></div>
        <div class="card"><div class="num">£{{ number_format($summary['sales'], 2) }}</div><div class="lbl">Sales</div></div>
        <div class="card"><div class="num">{{ $summary['delivery'] }}</div><div class="lbl">Delivery</div></div>
        <div class="card"><div class="num">{{ $summary['pickup'] }}</div><div class="lbl">Pickup</div></div>
    </div>

    @include('admin.orders._table', ['orders' => $orders])
    <div class="mt">{{ $orders->links() }}</div>
@endsection
