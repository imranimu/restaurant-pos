@extends('admin.layout')

@section('title', 'Dashboard')

@section('content')
    <h1>Today's Dashboard</h1>
    <p class="sub">{{ \Illuminate\Support\Carbon::parse($stats['date'])->format('l, d F Y') }}</p>

    <div class="cards">
        <div class="card"><div class="num">{{ $stats['orders'] }}</div><div class="lbl">Orders today</div></div>
        <div class="card"><div class="num">£{{ number_format($stats['sales'], 2) }}</div><div class="lbl">Sales today</div></div>
        <div class="card"><div class="num">{{ $stats['new_orders'] }}</div><div class="lbl">New orders waiting</div></div>
        <div class="card"><div class="num">{{ $stats['delivery'] }} / {{ $stats['pickup'] }}</div><div class="lbl">Delivery / Pickup</div></div>
    </div>

    <h2>Recent orders</h2>
    @include('admin.orders._table', ['orders' => $recent])
    <p class="mt"><a class="btn" href="{{ route('admin.orders.index') }}">Open order history</a></p>
@endsection
