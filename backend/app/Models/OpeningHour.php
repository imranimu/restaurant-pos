<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class OpeningHour extends Model
{
    protected $fillable = ['restaurant_id','day_of_week','opens_at','closes_at','is_closed'];

    protected function casts(): array
    {
        return ['day_of_week'=>'integer','is_closed'=>'boolean'];
    }

    public function restaurant()
    {
        return $this->belongsTo(Restaurant::class);
    }
}
