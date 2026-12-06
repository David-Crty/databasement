<?php

namespace App\Exceptions\User;

use Exception;

/**
 * The user also belongs to other organizations, so deleting the account would
 * reach beyond the one it is deleted from.
 */
class UserInOtherOrganizationsException extends Exception
{
    public function __construct()
    {
        parent::__construct('The user belongs to other organizations.');
    }
}
