<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class CustomerAddress extends Model
{
    protected $fillable = ['user_id','label','line1','line2','city','postcode','notes','is_default'];

    protected function casts(): array
    {
        return ['is_default'=>'boolean'];
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }
}
