import * as grpc from '@grpc/grpc-js';

const address = process.env['PROVENANCE_GRPC_URL'] ?? '0.0.0.0:5002';
const server = new grpc.Server();

server.bindAsync(address, grpc.ServerCredentials.createInsecure(), (error, port) => {
  if (error) {
    console.error(error);
    process.exit(1);
  }

  console.log(`Provenance gRPC server listening on ${address} (${port})`);
});
