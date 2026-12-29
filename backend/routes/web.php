<?php

use App\Http\Controllers\Admin\AdminAuthController;
use App\Http\Controllers\Admin\CatalogController;
use App\Http\Controllers\Admin\DashboardController;
use App\Http\Controllers\Admin\MenuChapterController;
use App\Http\Controllers\Admin\MenuItemController;
use App\Http\Controllers\Admin\OrderController;
use Illuminate\Support\Facades\Route;

Route::get('/', fn () => redirect()->route('admin.login'));

Route::prefix('admin')->name('admin.')->group(function () {
    Route::get('/login', [AdminAuthController::class, 'showLogin'])->name('login');
    Route::post('/login', [AdminAuthController::class, 'login']);
    Route::post('/logout', [AdminAuthController::class, 'logout'])->name('logout');

    Route::middleware(['auth', 'admin.role'])->group(function () {
        Route::get('/', [DashboardController::class, 'index'])->name('dashboard');

        Route::get('/orders', [OrderController::class, 'index'])->name('orders.index');
        Route::get('/orders/{order}', [OrderController::class, 'show'])->name('orders.show');
        Route::post('/orders/{order}/status', [OrderController::class, 'updateStatus'])->name('orders.status');
        Route::post('/orders/{order}/assign', [OrderController::class, 'assignDeliveryMan'])->name('orders.assign');

        Route::resource('chapters', MenuChapterController::class)->except(['show', 'destroy']);
        Route::resource('items', MenuItemController::class)->except(['show', 'destroy']);

        Route::get('/set-meals', [CatalogController::class, 'setMeals'])->name('set-meals.index');
        Route::get('/restaurants', [CatalogController::class, 'restaurants'])->name('restaurants.index');
        Route::get('/delivery-men', [CatalogController::class, 'deliveryMen'])->name('delivery-men.index');
    });
});
