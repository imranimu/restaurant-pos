<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Offer extends Model
{
    protected $fillable = ['restaurant_id','title','code','description','discount_type','discount_value','min_order','starts_at','ends_at','is_active'];

    protected function casts(): array
    {
        return ['discount_value'=>'decimal:2','min_order'=>'decimal:2','starts_at'=>'datetime','ends_at'=>'datetime','is_active'=>'boolean'];
    }

    public function restaurant()
    {
        return $this->belongsTo(Restaurant::class);
    }

    public function isCurrentlyActive(): bool
    {
        $now = now();

        return $this->is_active
            && (! $this->starts_at || $this->starts_at->lte($now))
            && (! $this->ends_at || $this->ends_at->gte($now));
    }
}
