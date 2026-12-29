<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class DeliveryMan extends Model
{
    protected $fillable = ['user_id','restaurant_id','vehicle','is_available','status'];

    protected function casts(): array
    {
        return ['is_available'=>'boolean'];
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function restaurant()
    {
        return $this->belongsTo(Restaurant::class);
    }

    public function assignments()
    {
        return $this->hasMany(DeliveryAssignment::class);
    }

    public function orders()
    {
        return $this->hasMany(Order::class);
    }
}
