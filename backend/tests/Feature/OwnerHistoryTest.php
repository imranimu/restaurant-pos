<?php

namespace Tests\Feature;

use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class OwnerHistoryTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(DatabaseSeeder::class);
    }

    public function test_owner_history_defaults_to_today_with_summary(): void
    {
        Sanctum::actingAs(User::where('email', 'admin@shahihandi.test')->firstOrFail());

        $response = $this->getJson('/api/v1/owner/orders');

        $response->assertOk()
            ->assertJsonPath('data.summary.date', now()->toDateString())
            // Seeder creates exactly two orders today.
            ->assertJsonPath('data.summary.orders', 2)
            ->assertJsonPath('data.summary.delivery', 1)
            ->assertJsonPath('data.summary.pickup', 1);
    }

    public function test_owner_history_for_a_past_date(): void
    {
        Sanctum::actingAs(User::where('email', 'admin@shahihandi.test')->firstOrFail());
        $yesterday = now()->subDay()->toDateString();

        $this->getJson("/api/v1/owner/orders?date={$yesterday}")
            ->assertOk()
            ->assertJsonPath('data.summary.date', $yesterday)
            ->assertJsonPath('data.summary.orders', 1);
    }

    public function test_customers_cannot_read_owner_history(): void
    {
        Sanctum::actingAs(User::where('email', 'customer@shahihandi.test')->firstOrFail());

        $this->getJson('/api/v1/owner/orders')->assertForbidden();
    }
}
