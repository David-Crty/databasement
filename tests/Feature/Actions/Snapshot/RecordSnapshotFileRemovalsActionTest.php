<?php

use App\Actions\Snapshot\RecordSnapshotFileRemovalsAction;
use App\Models\Snapshot;
use App\Models\SnapshotFile;

test('a removed copy is forgotten and a copy that is left records why', function () {
    $snapshot = Snapshot::factory()->create();
    $removed = SnapshotFile::factory()->for($snapshot)->create();
    $left = SnapshotFile::factory()->for($snapshot)->create();

    RecordSnapshotFileRemovalsAction::run($snapshot, [$removed->id => null, $left->id => 'Access Denied']);

    $this->assertModelMissing($removed);
    expect($left->fresh()->error)->toBe('Access Denied');
});

test('a copy whose upload failed, or that has no outcome, is left as it was', function () {
    $snapshot = Snapshot::factory()->create();
    $failedUpload = SnapshotFile::factory()->for($snapshot)->failed('Upload timed out')->create();
    $notAttempted = SnapshotFile::factory()->for($snapshot)->create();

    RecordSnapshotFileRemovalsAction::run($snapshot, [$failedUpload->id => null]);

    expect($failedUpload->fresh()->error)->toBe('Upload timed out')
        ->and($notAttempted->fresh()->error)->toBeNull();
});
