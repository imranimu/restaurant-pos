<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Restaurant;
use Illuminate\Http\JsonResponse;

class PublicController extends Controller
{
    public function restaurant(string $slug): JsonResponse
    {
        $restaurant = $this->findRestaurant($slug)
            ->load(['settings', 'openingHours', 'deliveryZones' => fn ($q) => $q->where('is_active', true)]);

        return response()->json(['data' => $restaurant]);
    }

    public function menu(string $slug): JsonResponse
    {
        $restaurant = $this->findRestaurant($slug);

        $chapters = $restaurant->chapters()
            ->where('is_active', true)
            ->orderBy('sort_order')
            ->with(['items' => function ($q) {
                $q->where('is_available', true)
                    ->orderBy('sort_order')
                    ->with(['optionGroups' => function ($g) {
                        $g->orderBy('sort_order')
                            ->with(['options' => fn ($o) => $o->where('is_available', true)->orderBy('sort_order')]);
                    }]);
            }])
            ->get();

        return response()->json([
            'data' => [
                'restaurant' => $restaurant->only(['id', 'name', 'slug']),
                'chapters' => $chapters,
            ],
        ]);
    }

    public function setMeals(string $slug): JsonResponse
    {
        $restaurant = $this->findRestaurant($slug);

        $setMeals = $restaurant->setMeals()
            ->where('is_active', true)
            ->orderBy('sort_order')
            ->with(['groups' => function ($g) {
                $g->orderBy('sort_order')
                    ->with(['choices' => fn ($c) => $c->where('is_available', true)->orderBy('sort_order')]);
            }])
            ->get();

        return response()->json(['data' => $setMeals]);
    }

    public function offers(string $slug): JsonResponse
    {
        $restaurant = $this->findRestaurant($slug);

        $offers = $restaurant->offers()
            ->where('is_active', true)
            ->get()
            ->filter(fn ($offer) => $offer->isCurrentlyActive())
            ->values();

        return response()->json(['data' => $offers]);
    }

    private function findRestaurant(string $slug): Restaurant
    {
        return Restaurant::where('slug', $slug)->where('is_active', true)->firstOrFail();
    }
}
