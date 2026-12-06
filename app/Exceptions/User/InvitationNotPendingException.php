<?php

namespace App\Exceptions\User;

use Exception;

/**
 * The invitation token invites nobody anymore: it was accepted, replaced or
 * never existed.
 */
class InvitationNotPendingException extends Exception
{
    public function __construct()
    {
        parent::__construct('The invitation is no longer pending.');
    }
}
