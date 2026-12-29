<?php

use App\Http\Controllers\Api\V1\AddressController;
use App\Http\Controllers\Api\V1\AuthController;
use App\Http\Controllers\Api\V1\DeliveryController;
use App\Http\Controllers\Api\V1\OrderController;
use App\Http\Controllers\Api\V1\OwnerOrderController;
use App\Http\Controllers\Api\V1\PublicController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function () {
    // Public
    Route::get('/restaurants/{slug}', [PublicController::class, 'restaurant']);
    Route::get('/restaurants/{slug}/menu', [PublicController::class, 'menu']);
    Route::get('/restaurants/{slug}/set-meals', [PublicController::class, 'setMeals']);
    Route::get('/restaurants/{slug}/offers', [PublicController::class, 'offers']);

    // Auth
    Route::post('/auth/register', [AuthController::class, 'register']);
    Route::post('/auth/login', [AuthController::class, 'login']);

    Route::middleware('auth:sanctum')->group(function () {
        Route::post('/auth/logout', [AuthController::class, 'logout']);
        Route::get('/auth/me', [AuthController::class, 'me']);

        Route::get('/addresses', [AddressController::class, 'index']);
        Route::post('/addresses', [AddressController::class, 'store']);
        Route::put('/addresses/{address}', [AddressController::class, 'update']);
        Route::delete('/addresses/{address}', [AddressController::class, 'destroy']);

        Route::get('/orders', [OrderController::class, 'index']);
        Route::post('/orders', [OrderController::class, 'store']);
        Route::get('/orders/{order}', [OrderController::class, 'show']);
        Route::post('/orders/{order}/pay-demo', [OrderController::class, 'payDemo']);

        Route::get('/delivery/me', [DeliveryController::class, 'me']);
        Route::patch('/delivery/availability', [DeliveryController::class, 'updateAvailability']);
        Route::get('/delivery/orders', [DeliveryController::class, 'orders']);
        Route::get('/delivery/orders/{order}', [DeliveryController::class, 'show']);
        Route::patch('/delivery/orders/{order}/status', [DeliveryController::class, 'updateStatus']);
        Route::post('/delivery/orders/{order}/cash-collected', [DeliveryController::class, 'cashCollected']);
        Route::get('/delivery/history', [DeliveryController::class, 'history']);

        Route::get('/owner/orders', [OwnerOrderController::class, 'index']);
    });
});
