export class ReadPersonalSettingsQuery {
  constructor(readonly userId: string) {}
}

export class ReadPersonalAgentSettingsQuery {
  constructor(readonly userId: string) {}
}

export class ReadUserSlotPluginMapQuery {
  constructor(readonly userId: string) {}
}

export class ReadPluginSettingsQuery {
  constructor(readonly input: { userId: string; serviceId: string }) {}
}
