<?php

namespace Tests\Feature;

use App\Models\MenuItem;
use App\Models\Restaurant;
use App\Models\SetMeal;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class OrderCreationTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(DatabaseSeeder::class);
        Sanctum::actingAs(User::where('email', 'customer@shahihandi.test')->firstOrFail());
    }

    public function test_order_total_is_calculated_server_side_with_options_and_set_meal(): void
    {
        $restaurant = Restaurant::where('slug', 'shahi-handi')->firstOrFail();
        $chicken = MenuItem::where('name', 'Chicken dum biryani')->firstOrFail();

        // Portion: Large (+3.00), Spice: Hot (0), Extras: Extra raita (+1.50)
        $optionIds = $chicken->optionGroups()->with('options')->get()
            ->flatMap(fn ($group) => $group->options)
            ->filter(fn ($option) => in_array($option->name, ['Large', 'Hot', 'Extra raita'], true))
            ->pluck('id')->all();

        $setMeal = SetMeal::where('name', 'Shahi Solo')->firstOrFail();
        // Main: Mutton (+1.95), Side: Mirchi ka salan (0), Sweet: Rabri firni (+0.75)
        $choiceIds = $setMeal->groups()->with('choices')->get()
            ->flatMap(fn ($group) => $group->choices)
            ->filter(fn ($choice) => in_array($choice->name, ['Mutton dum biryani', 'Mirchi ka salan', 'Rabri firni'], true))
            ->pluck('id')->all();

        $response = $this->postJson('/api/v1/orders', [
            'restaurant_id' => $restaurant->id,
            'type' => 'delivery',
            'payment_method' => 'card',
            'customer_name' => 'Demo Customer',
            'customer_phone' => '07123456789',
            'address' => '10 Demo Road, London',
            'postcode' => 'E1 2BB',
            // A lying client total must be ignored.
            'total' => 0.01,
            'items' => [
                ['menu_item_id' => $chicken->id, 'quantity' => 2, 'option_ids' => $optionIds],
                ['set_meal_id' => $setMeal->id, 'quantity' => 1, 'choice_ids' => $choiceIds],
            ],
        ]);

        // Chicken line: (12.95 + 3.00 + 1.50) * 2 = 34.90
        // Set meal line: 18.95 + 1.95 + 0.75 = 21.65
        // Subtotal 56.55, E1 delivery fee 1.99, total 58.54
        $response->assertCreated()
            ->assertJsonPath('data.subtotal', '56.55')
            ->assertJsonPath('data.delivery_fee', '1.99')
            ->assertJsonPath('data.total', '58.54')
            ->assertJsonPath('data.status', 'new')
            ->assertJsonPath('data.payment_status', 'pending');

        $this->assertDatabaseHas('order_items', [
            'name_snapshot' => 'Chicken dum biryani',
            'unit_price' => '17.45',
            'line_total' => '34.90',
        ]);
        $this->assertDatabaseHas('order_item_options', [
            'group_name' => 'Portion',
            'option_name' => 'Large',
        ]);
    }

    public function test_required_options_are_enforced(): void
    {
        $restaurant = Restaurant::where('slug', 'shahi-handi')->firstOrFail();
        $chicken = MenuItem::where('name', 'Chicken dum biryani')->firstOrFail();

        $this->postJson('/api/v1/orders', [
            'restaurant_id' => $restaurant->id,
            'type' => 'pickup',
            'payment_method' => 'cash',
            'customer_name' => 'Demo Customer',
            'customer_phone' => '07123456789',
            'items' => [
                ['menu_item_id' => $chicken->id, 'quantity' => 1, 'option_ids' => []],
            ],
        ])->assertUnprocessable()->assertJsonValidationErrors('items.0.option_ids');
    }

    public function test_demo_payment_records_brand_and_last4_only(): void
    {
        $restaurant = Restaurant::where('slug', 'shahi-handi')->firstOrFail();
        $chicken = MenuItem::where('name', 'Chicken dum biryani')->firstOrFail();
        $optionIds = $chicken->optionGroups()->with('options')->get()
            ->flatMap(fn ($group) => $group->options)
            ->filter(fn ($option) => in_array($option->name, ['Regular', 'Medium'], true))
            ->pluck('id')->all();

        $order = $this->postJson('/api/v1/orders', [
            'restaurant_id' => $restaurant->id,
            'type' => 'pickup',
            'payment_method' => 'card',
            'customer_name' => 'Demo Customer',
            'customer_phone' => '07123456789',
            'items' => [
                ['menu_item_id' => $chicken->id, 'quantity' => 1, 'option_ids' => $optionIds],
            ],
        ])->assertCreated()->json('data');

        $this->postJson("/api/v1/orders/{$order['id']}/pay-demo", [
            'brand' => 'Visa',
            'last4' => '4242',
        ])->assertOk()->assertJsonPath('data.payment_status', 'paid');

        $this->assertDatabaseHas('payments', [
            'order_id' => $order['id'],
            'brand' => 'Visa',
            'last4' => '4242',
            'status' => 'paid',
        ]);
    }
}
