<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->unsignedBigInteger('mdm_id')->nullable()->unique()->after('id');
            $table->unsignedBigInteger('school_id')->nullable()->after('mdm_id');
            $table->string('role')->default('student')->after('password');
            $table->string('identifier')->nullable()->after('role'); // NISN/NIP

            $table->foreign('school_id')->references('id')->on('schools')->cascadeOnDelete();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropForeign(['school_id']);
            $table->dropColumn(['mdm_id', 'school_id', 'role', 'identifier']);
        });
    }
};
