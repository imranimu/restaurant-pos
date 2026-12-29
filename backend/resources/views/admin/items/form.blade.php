@extends('admin.layout')
@section('title', $item->exists ? 'Edit Item' : 'New Item')
@section('content')
    <h1>{{ $item->exists ? 'Edit Menu Item' : 'New Menu Item' }}</h1>
    <form class="form mt" method="POST"
          action="{{ $item->exists ? route('admin.items.update', $item) : route('admin.items.store') }}">
        @csrf
        @if ($item->exists) @method('PUT') @endif
        <label>Chapter</label>
        <select name="menu_chapter_id" required>
            @foreach ($chapters as $chapter)
                <option value="{{ $chapter->id }}"
                    @selected(old('menu_chapter_id', $item->menu_chapter_id) == $chapter->id)>
                    {{ $chapter->restaurant->name }} — {{ $chapter->name }}
                </option>
            @endforeach
        </select>
        <label>Name</label>
        <input name="name" value="{{ old('name', $item->name) }}" required>
        <label>Slug (blank = auto)</label>
        <input name="slug" value="{{ old('slug', $item->slug) }}">
        <label>Description</label>
        <textarea name="description" rows="3">{{ old('description', $item->description) }}</textarea>
        <label>Price (£)</label>
        <input name="price" type="number" step="0.01" min="0" value="{{ old('price', $item->price) }}" required>
        <label>Image URL</label>
        <input name="image_url" type="url" value="{{ old('image_url', $item->image_url) }}">
        <label>Sort order</label>
        <input name="sort_order" type="number" min="0" value="{{ old('sort_order', $item->sort_order ?? 0) }}">
        <label class="check"><input type="checkbox" name="is_veg" value="1" @checked(old('is_veg', $item->is_veg))> Veg</label>
        <label class="check"><input type="checkbox" name="is_spicy" value="1" @checked(old('is_spicy', $item->is_spicy))> Spicy</label>
        <label class="check">
            <input type="checkbox" name="is_available" value="1"
                   @checked(old('is_available', $item->exists ? $item->is_available : true))> Available
        </label>
        <button class="btn gold mt" type="submit">Save item</button>
        <a class="btn ghost" href="{{ route('admin.items.index') }}">Back</a>
    </form>
@endsection
