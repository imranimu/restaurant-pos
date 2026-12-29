<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Admin\Concerns\ScopesRestaurants;
use App\Http\Controllers\Controller;
use App\Models\DeliveryMan;
use App\Models\Restaurant;
use App\Models\SetMeal;
use Illuminate\Http\Request;

class CatalogController extends Controller
{
    use ScopesRestaurants;

    public function setMeals(Request $request)
    {
        $setMeals = $this->scopeRestaurants($request, SetMeal::query())
            ->with(['restaurant:id,name', 'groups.choices'])
            ->orderBy('sort_order')->paginate(30);

        return view('admin.set-meals.index', compact('setMeals'));
    }

    public function restaurants(Request $request)
    {
        $ids = $request->user()->scopedRestaurantIds();
        $restaurants = Restaurant::when($ids !== null, fn ($q) => $q->whereIn('id', $ids))
            ->with('settings')->withCount(['orders', 'items'])->orderBy('name')->paginate(30);

        return view('admin.restaurants.index', compact('restaurants'));
    }

    public function deliveryMen(Request $request)
    {
        $deliveryMen = $this->scopeRestaurants($request, DeliveryMan::query())
            ->with(['user:id,name,email,phone', 'restaurant:id,name'])
            ->paginate(30);

        return view('admin.delivery-men.index', compact('deliveryMen'));
    }
}
