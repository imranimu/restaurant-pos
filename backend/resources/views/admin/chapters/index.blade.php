@extends('admin.layout')
@section('title', 'Menu Chapters')
@section('content')
    <h1>Menu Chapters</h1>
    <p class="sub">The chapters of the menu book.</p>
    <p><a class="btn gold" href="{{ route('admin.chapters.create') }}">New chapter</a></p>
    <table>
        <thead><tr><th>Name</th><th>Restaurant</th><th>Items</th><th>Sort</th><th>Active</th><th></th></tr></thead>
        <tbody>
        @forelse ($chapters as $chapter)
            <tr>
                <td>{{ $chapter->name }}<div class="muted">{{ $chapter->slug }}</div></td>
                <td>{{ $chapter->restaurant->name }}</td>
                <td>{{ $chapter->items_count }}</td>
                <td>{{ $chapter->sort_order }}</td>
                <td>{{ $chapter->is_active ? 'Yes' : 'No' }}</td>
                <td><a href="{{ route('admin.chapters.edit', $chapter) }}">Edit</a></td>
            </tr>
        @empty
            <tr><td colspan="6" class="muted">No chapters yet.</td></tr>
        @endforelse
        </tbody>
    </table>
    <div class="mt">{{ $chapters->links() }}</div>
@endsection
