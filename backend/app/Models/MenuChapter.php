<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class MenuChapter extends Model
{
    protected $fillable = ['restaurant_id','name','slug','description','sort_order','is_active'];

    protected function casts(): array
    {
        return ['sort_order'=>'integer','is_active'=>'boolean'];
    }

    public function restaurant()
    {
        return $this->belongsTo(Restaurant::class);
    }

    public function items()
    {
        return $this->hasMany(MenuItem::class);
    }
}
