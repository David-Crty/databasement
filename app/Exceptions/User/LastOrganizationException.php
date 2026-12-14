<?php

namespace App\Exceptions\User;

use Exception;

/**
 * A user cannot be removed from their only organization: they would be left
 * without access.
 */
class LastOrganizationException extends Exception
{
    public function __construct()
    {
        parent::__construct('A user must belong to at least one organization.');
    }
}
