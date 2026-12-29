<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Admin\Concerns\ScopesRestaurants;
use App\Http\Controllers\Controller;
use App\Models\Order;
use Illuminate\Http\Request;

class DashboardController extends Controller
{
    use ScopesRestaurants;

    public function index(Request $request)
    {
        $today = now()->toDateString();
        $base = $this->scopeRestaurants($request, Order::query()->whereDate('placed_at', $today));

        $stats = [
            'date' => $today,
            'orders' => (clone $base)->count(),
            'sales' => (float) (clone $base)->where('status', '!=', 'cancelled')->sum('total'),
            'delivery' => (clone $base)->where('type', 'delivery')->count(),
            'pickup' => (clone $base)->where('type', 'pickup')->count(),
            'new_orders' => (clone $base)->where('status', 'new')->count(),
        ];

        $recent = (clone $base)->with(['restaurant:id,name', 'items'])
            ->latest('placed_at')->limit(10)->get();

        return view('admin.dashboard', compact('stats', 'recent'));
    }
}
