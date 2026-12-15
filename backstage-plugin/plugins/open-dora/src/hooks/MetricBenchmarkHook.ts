import { useApi } from '@backstage/core-plugin-api';
import { useContext } from 'react';
import useAsync from 'react-use/lib/useAsync';
import { doraDataServiceApiRef } from '../services/DoraDataService';
import { MetricContext } from '../services/MetricContext';

export const useMetricBenchmark = (type: string) => {
  const { project } = useContext(MetricContext);
  const doraDataService = useApi(doraDataServiceApiRef);
  const { loading, error, value } = useAsync(
    () => doraDataService.retrieveBenchmarkData({ type, project }),
    [doraDataService, type, project],
  );

  return {
    error: loading ? undefined : error,
    benchmarkKey: loading ? undefined : value?.key,
    benchmarkValue: loading ? undefined : value?.value,
  };
};
