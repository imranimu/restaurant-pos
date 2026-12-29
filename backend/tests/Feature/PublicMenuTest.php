<?php

namespace Tests\Feature;

use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PublicMenuTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(DatabaseSeeder::class);
    }

    public function test_public_menu_returns_chapters_items_and_options(): void
    {
        $response = $this->getJson('/api/v1/restaurants/shahi-handi/menu');

        $response->assertOk()
            ->assertJsonPath('data.restaurant.slug', 'shahi-handi')
            ->assertJsonFragment(['name' => 'Biryani'])
            ->assertJsonFragment(['name' => 'Chicken dum biryani'])
            ->assertJsonFragment(['name' => 'Portion']);
    }

    public function test_public_set_meals_and_offers(): void
    {
        $this->getJson('/api/v1/restaurants/shahi-handi/set-meals')
            ->assertOk()
            ->assertJsonFragment(['name' => 'Shahi Solo']);

        $this->getJson('/api/v1/restaurants/shahi-handi/offers')
            ->assertOk()
            ->assertJsonFragment(['code' => 'WELCOME10']);
    }
}
