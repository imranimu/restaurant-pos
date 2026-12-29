@extends('admin.layout')
@section('title', 'Menu Items')
@section('content')
    <h1>Menu Items</h1>
    <p class="sub">Dishes in the menu book.</p>
    <p><a class="btn gold" href="{{ route('admin.items.create') }}">New item</a></p>
    <table>
        <thead><tr><th>Name</th><th>Chapter</th><th>Restaurant</th><th class="right">Price</th><th>Flags</th><th>Available</th><th></th></tr></thead>
        <tbody>
        @forelse ($items as $item)
            <tr>
                <td>{{ $item->name }}<div class="muted">{{ $item->description }}</div></td>
                <td>{{ $item->chapter->name }}</td>
                <td>{{ $item->restaurant->name }}</td>
                <td class="right">£{{ number_format((float) $item->price, 2) }}</td>
                <td>{{ $item->is_veg ? 'Veg ' : '' }}{{ $item->is_spicy ? 'Spicy' : '' }}</td>
                <td>{{ $item->is_available ? 'Yes' : 'No' }}</td>
                <td><a href="{{ route('admin.items.edit', $item) }}">Edit</a></td>
            </tr>
        @empty
            <tr><td colspan="7" class="muted">No items yet.</td></tr>
        @endforelse
        </tbody>
    </table>
    <div class="mt">{{ $items->links() }}</div>
@endsection
