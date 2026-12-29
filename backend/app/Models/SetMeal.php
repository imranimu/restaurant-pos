<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class SetMeal extends Model
{
    protected $fillable = ['restaurant_id','name','description','price','compare_at_price','image_url','is_active','sort_order'];

    protected function casts(): array
    {
        return ['price'=>'decimal:2','compare_at_price'=>'decimal:2','is_active'=>'boolean','sort_order'=>'integer'];
    }

    public function restaurant()
    {
        return $this->belongsTo(Restaurant::class);
    }

    public function groups()
    {
        return $this->hasMany(SetMealGroup::class);
    }

    public function getSavingAttribute(): ?float
    {
        return $this->compare_at_price !== null
            ? round((float) $this->compare_at_price - (float) $this->price, 2)
            : null;
    }

    protected $appends = ['saving'];
}
