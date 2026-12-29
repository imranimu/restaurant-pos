<?php

namespace App\Http\Controllers\Admin\Concerns;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;

trait ScopesRestaurants
{
    /** Apply owner/manager restaurant scoping to a query with restaurant_id. */
    protected function scopeRestaurants(Request $request, Builder $query): Builder
    {
        $ids = $request->user()->scopedRestaurantIds();

        return $ids === null ? $query : $query->whereIn('restaurant_id', $ids);
    }

    protected function assertRestaurantAccess(Request $request, int $restaurantId): void
    {
        $ids = $request->user()->scopedRestaurantIds();
        abort_if($ids !== null && ! in_array($restaurantId, $ids, true), 403);
    }
}
