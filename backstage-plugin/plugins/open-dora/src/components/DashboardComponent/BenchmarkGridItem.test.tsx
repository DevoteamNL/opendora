import { act, fireEvent } from '@testing-library/react';
import { rest } from 'msw';
import React from 'react';
import {
  delayRequest,
  renderComponentWithApis,
} from '../../../testing/component-test-utils';
import { benchmarkUrl } from '../../../testing/mswHandlers';
import '../../i18n';
import { MetricContext } from '../../services/MetricContext';
import { server } from '../../setupTests';
import { BenchmarkGridItem } from './BenchmarkGridItem';

describe('BenchmarkGridItem', () => {
  function renderBenchmarkGridItem() {
    return renderComponentWithApis(<BenchmarkGridItem type="df" />);
  }

  it('requests the current project when switching dashboards', async () => {
    server.use(
      rest.get(benchmarkUrl, (req, res, ctx) => {
        const params = req.url.searchParams;
        const project = params.get('project') ?? 'global';
        return res(
          ctx.json({
            key: 'on-demand',
            value: `${params.get('type')}-${project}`,
          }),
        );
      }),
    );

    const Dashboard = () => {
      const [project, setProject] = React.useState<string>();
      return (
        <MetricContext.Provider value={{ aggregation: 'weekly', project }}>
          <button onClick={() => setProject('checkout')}>Checkout</button>
          <BenchmarkGridItem type="df" />
        </MetricContext.Provider>
      );
    };

    const { getByText, findByText } = await renderComponentWithApis(
      <Dashboard />,
    );
    expect(getByText(/df-global/)).toBeInTheDocument();
    fireEvent.click(getByText('Checkout'));
    expect(await findByText(/df-checkout/)).toBeInTheDocument();
  });

  it('should show the benchmark returned from the server', async () => {
    const { queryByText } = await renderBenchmarkGridItem();

    expect(queryByText('On-demand', { exact: false })).not.toBeNull();
  });

  it('should show loading indicator when waiting on the benchmark to return', async () => {
    delayRequest({ key: 'week-elite', value: '3' }, benchmarkUrl);

    const { queryByText, queryByRole, findByRole } =
      await renderBenchmarkGridItem();

    expect(await findByRole('progressbar')).not.toBeNull();
    expect(queryByText('3 deployment days per week(elite)')).toBeNull();

    await act(async () => {
      jest.runAllTimers();
    });

    expect(queryByRole('progressbar')).toBeNull();
    expect(queryByText('3 deployment days per week(elite)')).not.toBeNull();
  });

  it('should show the error returned from the service', async () => {
    server.use(
      rest.get(benchmarkUrl, (_, res, ctx) => {
        return res(ctx.status(401));
      }),
    );
    const { queryByText } = await renderBenchmarkGridItem();
    expect(queryByText('Error: Unauthorized')).not.toBeNull();
  });
});
