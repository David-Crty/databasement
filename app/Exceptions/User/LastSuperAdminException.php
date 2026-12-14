<?php

namespace App\Exceptions\User;

use Exception;

/**
 * The only super admin cannot lose the flag: at least one is required.
 */
class LastSuperAdminException extends Exception
{
    public function __construct()
    {
        parent::__construct('At least one super administrator is required.');
    }
}
