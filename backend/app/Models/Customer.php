<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Customer extends Model
{
    protected $fillable = ['user_id','restaurant_id','date_of_birth','marketing_opt_in'];

    protected function casts(): array
    {
        return ['date_of_birth'=>'date','marketing_opt_in'=>'boolean'];
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function restaurant()
    {
        return $this->belongsTo(Restaurant::class);
    }
}
