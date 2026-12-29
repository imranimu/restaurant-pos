<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class SetMealGroup extends Model
{
    protected $fillable = ['restaurant_id','set_meal_id','name','min_select','max_select','sort_order'];

    protected function casts(): array
    {
        return ['min_select'=>'integer','max_select'=>'integer','sort_order'=>'integer'];
    }

    public function restaurant()
    {
        return $this->belongsTo(Restaurant::class);
    }

    public function setMeal()
    {
        return $this->belongsTo(SetMeal::class);
    }

    public function choices()
    {
        return $this->hasMany(SetMealChoice::class);
    }
}
