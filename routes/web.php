<?php

use Illuminate\Support\Facades\Route;

Route::redirect('/', '/login')->name('home');
Route::inertia('/login', 'auth/login')->name('login');
Route::inertia('/dashboard', 'dashboard')->name('dashboard');

