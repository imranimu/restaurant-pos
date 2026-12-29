@extends('admin.layout')
@section('title', $chapter->exists ? 'Edit Chapter' : 'New Chapter')
@section('content')
    <h1>{{ $chapter->exists ? 'Edit Chapter' : 'New Chapter' }}</h1>
    <form class="form mt" method="POST"
          action="{{ $chapter->exists ? route('admin.chapters.update', $chapter) : route('admin.chapters.store') }}">
        @csrf
        @if ($chapter->exists) @method('PUT') @endif
        <label>Restaurant</label>
        <select name="restaurant_id" required>
            @foreach ($restaurants as $restaurant)
                <option value="{{ $restaurant->id }}"
                    @selected(old('restaurant_id', $chapter->restaurant_id) == $restaurant->id)>
                    {{ $restaurant->name }}
                </option>
            @endforeach
        </select>
        <label>Name</label>
        <input name="name" value="{{ old('name', $chapter->name) }}" required>
        <label>Slug (blank = auto)</label>
        <input name="slug" value="{{ old('slug', $chapter->slug) }}">
        <label>Description</label>
        <textarea name="description" rows="3">{{ old('description', $chapter->description) }}</textarea>
        <label>Sort order</label>
        <input name="sort_order" type="number" min="0" value="{{ old('sort_order', $chapter->sort_order ?? 0) }}">
        <label class="check">
            <input type="checkbox" name="is_active" value="1"
                   @checked(old('is_active', $chapter->exists ? $chapter->is_active : true))> Active
        </label>
        <button class="btn gold mt" type="submit">Save chapter</button>
        <a class="btn ghost" href="{{ route('admin.chapters.index') }}">Back</a>
    </form>
@endsection
