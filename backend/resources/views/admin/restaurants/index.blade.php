@extends('admin.layout')
@section('title', 'Restaurants')
@section('content')
    <h1>Restaurants</h1>
    <p class="sub">Multi-restaurant-ready: add more restaurants as data, no code change.</p>
    <table>
        <thead><tr><th>Name</th><th>Slug</th><th>Contact</th><th>Address</th><th>Items</th><th>Orders</th><th>Open</th></tr></thead>
        <tbody>
        @forelse ($restaurants as $restaurant)
            <tr>
                <td>{{ $restaurant->name }}<div class="muted">{{ $restaurant->tagline }}</div></td>
                <td>{{ $restaurant->slug }}</td>
                <td>{{ $restaurant->phone }}<div class="muted">{{ $restaurant->email }}</div></td>
                <td>{{ $restaurant->address }} {{ $restaurant->postcode }}</td>
                <td>{{ $restaurant->items_count }}</td>
                <td>{{ $restaurant->orders_count }}</td>
                <td>{{ $restaurant->settings?->is_open ? 'Open' : 'Closed' }}</td>
            </tr>
        @empty
            <tr><td colspan="7" class="muted">No restaurants yet.</td></tr>
        @endforelse
        </tbody>
    </table>
    <div class="mt">{{ $restaurants->links() }}</div>
@endsection
