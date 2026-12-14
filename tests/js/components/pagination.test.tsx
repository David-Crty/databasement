import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { Pagination } from '@/components/ui/pagination';
import type { Paginated } from '@/types';

const meta: Paginated<unknown>['meta'] = {
    current_page: 2,
    from: 21,
    last_page: 3,
    links: [
        { url: '/list?page=1', label: '&laquo; Previous', page: 1, active: false },
        { url: '/list?page=1', label: '1', page: 1, active: false },
        { url: '/list?page=2', label: '2', page: 2, active: true },
        { url: '/list?page=3', label: '3', page: 3, active: false },
        { url: '/list?page=3', label: 'Next &raquo;', page: 3, active: false },
    ],
    path: '/list',
    per_page: 20,
    to: 40,
    total: 45,
};

describe('pagination of a list loaded as JSON', () => {
    it('pages through a callback instead of visits', async () => {
        const onPage = vi.fn();
        render(<Pagination meta={meta} onPage={onPage} />);

        await userEvent.click(screen.getByRole('button', { name: 'Go to page 3' }));
        expect(onPage).toHaveBeenLastCalledWith(3);

        await userEvent.click(screen.getAllByRole('button', { name: 'Previous' })[0]!);
        expect(onPage).toHaveBeenLastCalledWith(1);
        expect(screen.getByText('2', { selector: '[aria-current="page"]' })).toBeInTheDocument();
    });

    it('shows nothing for a single page', () => {
        const { container } = render(<Pagination meta={{ ...meta, last_page: 1 }} onPage={vi.fn()} />);

        expect(container).toBeEmptyDOMElement();
    });
});
