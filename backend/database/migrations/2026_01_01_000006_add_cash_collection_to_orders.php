<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            // Set when the delivery rider confirms cash was collected for a
            // cash-on-delivery order. Null = cash still to collect.
            $table->timestamp('cash_collected_at')->nullable()->after('delivered_at');
        });

        // Backfill already-delivered cash orders (e.g. seeded demo data):
        // the cash must have changed hands at delivery time.
        DB::table('orders')
            ->where('payment_method', 'cash')
            ->where('status', 'delivered')
            ->whereNotNull('delivered_at')
            ->update([
                'cash_collected_at' => DB::raw('delivered_at'),
                'payment_status' => 'paid',
            ]);
    }

    public function down(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            $table->dropColumn('cash_collected_at');
        });
    }
};
