<?php

use KKomelin\TranslatableStringExporter\Core\CodeParser;
use KKomelin\TranslatableStringExporter\Core\StringExtractor;

test('the string exporter extracts keys from TSX, quotes and parentheses included', function () {
    $file = tempnam(sys_get_temp_dir(), 'tsx').'.tsx';
    file_put_contents($file, <<<'TSX'
        export function Page({ count }: { count: number }) {
            return (
                <>
                    <h1>{__('Volumes')}</h1>
                    <p>{__("You're in demo mode. Some data modifications are disabled.")}</p>
                    <p>{__('Size (bytes)', { unit: 'B' })}</p>
                    <p>{trans_choice(':count agent needs an update|:count agents need an update', count)}</p>
                    <p>
                        {__(
                            'A key Prettier moved to its own line.',
                        )}
                    </p>
                </>
            );
        }
        TSX);

    $strings = (new CodeParser)->parse(new \Symfony\Component\Finder\SplFileInfo($file, '', basename($file)));
    unlink($file);

    expect($strings)->toContain(
        'Volumes',
        "You're in demo mode. Some data modifications are disabled.",
        'Size (bytes)',
        ':count agent needs an update|:count agents need an update',
        'A key Prettier moved to its own line.',
    );
});

test('the exporter scans the React app', function () {
    expect(array_keys((new StringExtractor)->extract()))->toContain('What changed in each release of Databasement');
});
