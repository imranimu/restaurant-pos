<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('restaurants', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('slug')->unique();
            $table->string('tagline')->nullable();
            $table->text('description')->nullable();
            $table->string('logo_url')->nullable();
            $table->string('cover_url')->nullable();
            $table->string('phone')->nullable();
            $table->string('email')->nullable();
            $table->string('address')->nullable();
            $table->string('postcode')->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        // users.restaurant_id FK added now that restaurants exists.
        Schema::table('users', function (Blueprint $table) {
            $table->foreign('restaurant_id')->references('id')->on('restaurants')->nullOnDelete();
        });

        Schema::create('restaurant_settings', function (Blueprint $table) {
            $table->id();
            $table->foreignId('restaurant_id')->unique()->constrained()->cascadeOnDelete();
            $table->string('currency', 3)->default('GBP');
            $table->string('timezone')->default('Europe/London');
            $table->decimal('min_order', 10, 2)->default(0);
            $table->decimal('default_delivery_fee', 10, 2)->default(2.99);
            $table->boolean('is_open')->default(true);
            $table->boolean('accepts_delivery')->default(true);
            $table->boolean('accepts_pickup')->default(true);
            $table->string('theme_primary')->default('#0b3d2e');
            $table->string('theme_accent')->default('#c9a227');
            $table->json('extra')->nullable();
            $table->timestamps();
        });

        Schema::create('opening_hours', function (Blueprint $table) {
            $table->id();
            $table->foreignId('restaurant_id')->constrained()->cascadeOnDelete();
            $table->unsignedTinyInteger('day_of_week'); // 0=Sunday .. 6=Saturday
            $table->time('opens_at')->nullable();
            $table->time('closes_at')->nullable();
            $table->boolean('is_closed')->default(false);
            $table->timestamps();
            $table->unique(['restaurant_id', 'day_of_week']);
        });

        Schema::create('delivery_zones', function (Blueprint $table) {
            $table->id();
            $table->foreignId('restaurant_id')->constrained()->cascadeOnDelete();
            $table->string('name');
            $table->string('postcode_prefix')->nullable()->index();
            $table->decimal('fee', 10, 2)->default(2.99);
            $table->decimal('min_order', 10, 2)->default(0);
            $table->unsignedSmallInteger('estimated_minutes')->default(45);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('delivery_zones');
        Schema::dropIfExists('opening_hours');
        Schema::dropIfExists('restaurant_settings');
        Schema::table('users', function (Blueprint $table) {
            $table->dropForeign(['restaurant_id']);
        });
        Schema::dropIfExists('restaurants');
    }
};
