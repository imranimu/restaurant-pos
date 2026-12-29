<?php

namespace Tests\Feature;

use App\Models\DeliveryAssignment;
use App\Models\Order;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class DeliveryAppTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(DatabaseSeeder::class);
    }

    private function rider(): User
    {
        return User::where('email', 'delivery@shahihandi.test')->firstOrFail();
    }

    public function test_rider_profile_and_availability_toggle(): void
    {
        Sanctum::actingAs($this->rider());

        $this->getJson('/api/v1/delivery/me')
            ->assertOk()
            ->assertJsonPath('data.user.role', 'delivery_man')
            ->assertJsonPath('data.restaurant.slug', 'shahi-handi')
            ->assertJsonPath('data.delivery_man.is_available', true);

        $this->patchJson('/api/v1/delivery/availability', ['is_available' => false])
            ->assertOk()
            ->assertJsonPath('data.delivery_man.is_available', false);

        $this->assertDatabaseHas('delivery_men', [
            'user_id' => $this->rider()->id,
            'is_available' => false,
        ]);
    }

    public function test_customer_cannot_use_delivery_endpoints(): void
    {
        Sanctum::actingAs(User::where('email', 'customer@shahihandi.test')->firstOrFail());

        $this->getJson('/api/v1/delivery/me')->assertForbidden();
        $this->getJson('/api/v1/delivery/history')->assertForbidden();
        $this->patchJson('/api/v1/delivery/availability', ['is_available' => true])->assertForbidden();
    }

    public function test_assigned_order_detail_and_ownership(): void
    {
        $assignment = DeliveryAssignment::where('status', 'assigned')->firstOrFail();

        Sanctum::actingAs($this->rider());
        $this->getJson("/api/v1/delivery/orders/{$assignment->order_id}")
            ->assertOk()
            ->assertJsonPath('data.order.id', $assignment->order_id)
            ->assertJsonStructure(['data' => ['assignment', 'order' => ['items', 'restaurant', 'cash_to_collect']]]);

        // An order with no assignment to this rider is forbidden.
        $unassigned = Order::whereNull('delivery_man_id')->firstOrFail();
        $this->getJson("/api/v1/delivery/orders/{$unassigned->id}")->assertForbidden();
    }

    public function test_cash_collected_marks_cod_order_paid(): void
    {
        $rider = $this->rider();
        // Turn the seeded active assignment into a COD order to collect.
        $assignment = DeliveryAssignment::where('delivery_man_id', $rider->deliveryManProfile->id)
            ->where('status', 'assigned')->firstOrFail();
        $assignment->order->update([
            'payment_method' => 'cash',
            'payment_status' => 'cash_on_delivery',
            'cash_collected_at' => null,
        ]);

        Sanctum::actingAs($rider);
        $this->postJson("/api/v1/delivery/orders/{$assignment->order_id}/cash-collected")
            ->assertOk()
            ->assertJsonPath('data.order.payment_status', 'paid')
            ->assertJsonPath('data.order.cash_to_collect', 0);

        $this->assertDatabaseHas('payments', [
            'order_id' => $assignment->order_id,
            'method' => 'cash',
            'status' => 'paid',
        ]);
    }

    public function test_delivered_with_cash_collected_flag(): void
    {
        $rider = $this->rider();
        $assignment = DeliveryAssignment::where('delivery_man_id', $rider->deliveryManProfile->id)
            ->where('status', 'assigned')->firstOrFail();
        $assignment->order->update([
            'payment_method' => 'cash',
            'payment_status' => 'cash_on_delivery',
            'cash_collected_at' => null,
        ]);

        Sanctum::actingAs($rider);
        $this->patchJson("/api/v1/delivery/orders/{$assignment->order_id}/status", [
            'status' => 'delivered',
            'cash_collected' => true,
        ])->assertOk()->assertJsonPath('data.status', 'delivered');

        $order = $assignment->order->fresh();
        $this->assertSame('delivered', $order->status);
        $this->assertSame('paid', $order->payment_status);
        $this->assertNotNull($order->cash_collected_at);
    }

    public function test_history_defaults_to_today_with_summary(): void
    {
        $rider = $this->rider();
        // Complete the seeded active assignment today.
        $assignment = DeliveryAssignment::where('delivery_man_id', $rider->deliveryManProfile->id)
            ->where('status', 'assigned')->firstOrFail();
        $assignment->update(['status' => 'delivered', 'delivered_at' => now()]);
        $assignment->order->update(['status' => 'delivered', 'delivered_at' => now()]);

        Sanctum::actingAs($rider);
        $this->getJson('/api/v1/delivery/history')
            ->assertOk()
            ->assertJsonPath('data.summary.date', now()->toDateString())
            ->assertJsonPath('data.summary.deliveries', 1)
            ->assertJsonStructure(['data' => ['summary' => ['cash_collected', 'delivery_fees', 'active'], 'assignments']]);

        // Past seeded deliveries appear on their own date, not today.
        $past = now()->subDay()->toDateString();
        $this->getJson("/api/v1/delivery/history?date={$past}")
            ->assertOk()
            ->assertJsonPath('data.summary.date', $past)
            ->assertJsonPath('data.summary.deliveries', 1);
    }
}
