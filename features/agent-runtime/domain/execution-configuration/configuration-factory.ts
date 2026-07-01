import {
  Configuration,
  type ConfigurationCreateInput,
  type ConfigurationSnapshot,
} from './configuration.js';

export interface ConfigurationFactory {
  create(input: ConfigurationCreateInput): Configuration;
  rehydrate(snapshot: ConfigurationSnapshot): Configuration;
}

export class DefaultConfigurationFactory implements ConfigurationFactory {
  create(input: ConfigurationCreateInput): Configuration {
    return Configuration.create(input);
  }

  rehydrate(snapshot: ConfigurationSnapshot): Configuration {
    return Configuration.rehydrate(snapshot);
  }
}
