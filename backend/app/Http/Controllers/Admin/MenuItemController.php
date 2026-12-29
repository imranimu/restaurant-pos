<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Admin\Concerns\ScopesRestaurants;
use App\Http\Controllers\Controller;
use App\Models\MenuChapter;
use App\Models\MenuItem;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class MenuItemController extends Controller
{
    use ScopesRestaurants;

    public function index(Request $request)
    {
        $items = $this->scopeRestaurants($request, MenuItem::query())
            ->with(['restaurant:id,name', 'chapter:id,name'])
            ->orderBy('restaurant_id')->orderBy('menu_chapter_id')->orderBy('sort_order')
            ->paginate(30);

        return view('admin.items.index', compact('items'));
    }

    public function create(Request $request)
    {
        return view('admin.items.form', [
            'item' => new MenuItem,
            'chapters' => $this->chapters($request),
        ]);
    }

    public function store(Request $request)
    {
        $data = $this->validated($request);
        $this->assertRestaurantAccess($request, (int) $data['restaurant_id']);
        $data['slug'] = $data['slug'] ?: Str::slug($data['name']);
        MenuItem::create($data);

        return redirect()->route('admin.items.index')->with('success', 'Menu item created.');
    }

    public function edit(Request $request, MenuItem $item)
    {
        $this->assertRestaurantAccess($request, $item->restaurant_id);

        return view('admin.items.form', [
            'item' => $item,
            'chapters' => $this->chapters($request),
        ]);
    }

    public function update(Request $request, MenuItem $item)
    {
        $this->assertRestaurantAccess($request, $item->restaurant_id);
        $data = $this->validated($request, $item);
        $this->assertRestaurantAccess($request, (int) $data['restaurant_id']);
        $data['slug'] = $data['slug'] ?: Str::slug($data['name']);
        $item->update($data);

        return redirect()->route('admin.items.index')->with('success', 'Menu item updated.');
    }

    private function chapters(Request $request)
    {
        return $this->scopeRestaurants($request, MenuChapter::query())
            ->with('restaurant:id,name')->orderBy('sort_order')->get();
    }

    private function validated(Request $request, ?MenuItem $item = null): array
    {
        $chapter = MenuChapter::find($request->input('menu_chapter_id'));

        $data = $request->validate([
            'menu_chapter_id' => ['required', 'integer', 'exists:menu_chapters,id'],
            'name' => ['required', 'string', 'max:255'],
            'slug' => ['nullable', 'string', 'max:255',
                Rule::unique('menu_items', 'slug')
                    ->where('restaurant_id', $chapter?->restaurant_id)
                    ->ignore($item?->id)],
            'description' => ['nullable', 'string', 'max:1000'],
            'price' => ['required', 'numeric', 'min:0'],
            'image_url' => ['nullable', 'url', 'max:1000'],
            'sort_order' => ['nullable', 'integer', 'min:0'],
        ]);

        // Restaurant always follows the chapter, never a separate form field.
        $data['restaurant_id'] = $chapter->restaurant_id;
        $data['is_veg'] = $request->boolean('is_veg');
        $data['is_spicy'] = $request->boolean('is_spicy');
        $data['is_available'] = $request->boolean('is_available');
        $data['sort_order'] = $data['sort_order'] ?? 0;

        return $data;
    }
}
