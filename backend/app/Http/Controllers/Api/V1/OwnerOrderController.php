<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Order;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class OwnerOrderController extends Controller
{
    /** Date-wise order history; defaults to today. */
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        abort_unless($user->isAdmin(), 403, 'Owner/admin access only.');

        $data = $request->validate([
            'date' => ['nullable', 'date_format:Y-m-d'],
            'restaurant_id' => ['nullable', 'integer', 'exists:restaurants,id'],
        ]);

        $date = $data['date'] ?? now()->toDateString();
        $scoped = $user->scopedRestaurantIds();

        $query = Order::query()
            ->whereDate('placed_at', $date)
            ->when($scoped !== null, fn ($q) => $q->whereIn('restaurant_id', $scoped))
            ->when(! empty($data['restaurant_id']), fn ($q) => $q->where('restaurant_id', $data['restaurant_id']));

        $summary = [
            'date' => $date,
            'orders' => (clone $query)->count(),
            'sales' => round((float) (clone $query)->where('status', '!=', 'cancelled')->sum('total'), 2),
            'delivery' => (clone $query)->where('type', 'delivery')->count(),
            'pickup' => (clone $query)->where('type', 'pickup')->count(),
        ];

        $orders = $query->with(['items.options', 'restaurant:id,name,slug', 'deliveryMan.user:id,name,phone'])
            ->latest('placed_at')
            ->paginate(50);

        return response()->json([
            'data' => [
                'summary' => $summary,
                'orders' => $orders,
            ],
        ]);
    }
}
