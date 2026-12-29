<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class DeliveryZone extends Model
{
    protected $fillable = ['restaurant_id','name','postcode_prefix','fee','min_order','estimated_minutes','is_active'];

    protected function casts(): array
    {
        return ['fee'=>'decimal:2','min_order'=>'decimal:2','estimated_minutes'=>'integer','is_active'=>'boolean'];
    }

    public function restaurant()
    {
        return $this->belongsTo(Restaurant::class);
    }
}
