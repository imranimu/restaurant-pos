@extends('admin.layout')
@section('title', 'Delivery Men')
@section('content')
    <h1>Delivery Men</h1>
    <p class="sub">Riders who can receive assigned orders in the delivery app/API.</p>
    <table>
        <thead><tr><th>Name</th><th>Contact</th><th>Restaurant</th><th>Vehicle</th><th>Available</th><th>Status</th></tr></thead>
        <tbody>
        @forelse ($deliveryMen as $man)
            <tr>
                <td>{{ $man->user->name }}</td>
                <td>{{ $man->user->phone }}<div class="muted">{{ $man->user->email }}</div></td>
                <td>{{ $man->restaurant->name }}</td>
                <td>{{ $man->vehicle }}</td>
                <td><span class="badge">{{ $man->is_available ? 'Online' : 'Offline' }}</span></td>
                <td><span class="badge">{{ $man->status }}</span></td>
            </tr>
        @empty
            <tr><td colspan="6" class="muted">No delivery men yet.</td></tr>
        @endforelse
        </tbody>
    </table>
    <div class="mt">{{ $deliveryMen->links() }}</div>
@endsection
