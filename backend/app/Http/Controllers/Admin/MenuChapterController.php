<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Admin\Concerns\ScopesRestaurants;
use App\Http\Controllers\Controller;
use App\Models\MenuChapter;
use App\Models\Restaurant;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class MenuChapterController extends Controller
{
    use ScopesRestaurants;

    public function index(Request $request)
    {
        $chapters = $this->scopeRestaurants($request, MenuChapter::query())
            ->with('restaurant:id,name')->withCount('items')
            ->orderBy('restaurant_id')->orderBy('sort_order')->paginate(30);

        return view('admin.chapters.index', compact('chapters'));
    }

    public function create(Request $request)
    {
        return view('admin.chapters.form', [
            'chapter' => new MenuChapter,
            'restaurants' => $this->restaurants($request),
        ]);
    }

    public function store(Request $request)
    {
        $data = $this->validated($request);
        $this->assertRestaurantAccess($request, (int) $data['restaurant_id']);
        $data['slug'] = $data['slug'] ?: Str::slug($data['name']);
        MenuChapter::create($data);

        return redirect()->route('admin.chapters.index')->with('success', 'Chapter created.');
    }

    public function edit(Request $request, MenuChapter $chapter)
    {
        $this->assertRestaurantAccess($request, $chapter->restaurant_id);

        return view('admin.chapters.form', [
            'chapter' => $chapter,
            'restaurants' => $this->restaurants($request),
        ]);
    }

    public function update(Request $request, MenuChapter $chapter)
    {
        $this->assertRestaurantAccess($request, $chapter->restaurant_id);
        $data = $this->validated($request, $chapter);
        $this->assertRestaurantAccess($request, (int) $data['restaurant_id']);
        $data['slug'] = $data['slug'] ?: Str::slug($data['name']);
        $chapter->update($data);

        return redirect()->route('admin.chapters.index')->with('success', 'Chapter updated.');
    }

    private function restaurants(Request $request)
    {
        $ids = $request->user()->scopedRestaurantIds();

        return Restaurant::when($ids !== null, fn ($q) => $q->whereIn('id', $ids))
            ->orderBy('name')->get(['id', 'name']);
    }

    private function validated(Request $request, ?MenuChapter $chapter = null): array
    {
        $data = $request->validate([
            'restaurant_id' => ['required', 'integer', 'exists:restaurants,id'],
            'name' => ['required', 'string', 'max:255'],
            'slug' => ['nullable', 'string', 'max:255',
                Rule::unique('menu_chapters', 'slug')
                    ->where('restaurant_id', $request->input('restaurant_id'))
                    ->ignore($chapter?->id)],
            'description' => ['nullable', 'string', 'max:1000'],
            'sort_order' => ['nullable', 'integer', 'min:0'],
            'is_active' => ['nullable', 'boolean'],
        ]);
        $data['is_active'] = $request->boolean('is_active');
        $data['sort_order'] = $data['sort_order'] ?? 0;

        return $data;
    }
}
