<?php

return [
    // Stripe keys will be added in the payment phase. Never commit secrets.
    'stripe' => [
        'key' => env('STRIPE_KEY'),
        'secret' => env('STRIPE_SECRET'),
    ],
];
