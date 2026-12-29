<?php

namespace Tests\Feature;

use App\Models\DeliveryAssignment;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class DeliveryStatusTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(DatabaseSeeder::class);
    }

    public function test_assigned_delivery_man_can_update_status(): void
    {
        $rider = User::where('email', 'delivery@shahihandi.test')->firstOrFail();
        Sanctum::actingAs($rider);

        $assignment = DeliveryAssignment::where('delivery_man_id', $rider->deliveryManProfile->id)
            ->where('status', 'assigned')->firstOrFail();

        $this->patchJson("/api/v1/delivery/orders/{$assignment->order_id}/status", [
            'status' => 'on_its_way',
        ])->assertOk()->assertJsonPath('data.status', 'on_its_way');

        $this->assertDatabaseHas('orders', [
            'id' => $assignment->order_id,
            'status' => 'on_its_way',
        ]);
    }

    public function test_unassigned_user_cannot_update_delivery_status(): void
    {
        $assignment = DeliveryAssignment::where('status', 'assigned')->firstOrFail();

        // A customer token must not move another delivery delivery.
        Sanctum::actingAs(User::where('email', 'customer@shahihandi.test')->firstOrFail());
        $this->patchJson("/api/v1/delivery/orders/{$assignment->order_id}/status", [
            'status' => 'delivered',
        ])->assertForbidden();
    }
}
