#!/bin/bash
echo "Deploying all workers..."

echo "Worker: manidala-admin"
cd workers/manidala-admin
npx wrangler deploy --name manidala-admin
cd ../..

echo "Worker: manidala-creator-hub"
cd workers/manidala-creator-hub
npx wrangler deploy --name manidala-creator-hub
cd ../..

echo "Worker: manidala-image"
cd workers/manidala-image
npx wrangler deploy --name manidala-image
cd ../..

echo "Worker: manidala-recommendation"
cd workers/manidala-recommendation
npx wrangler deploy --name manidala-recommendation
cd ../..

echo "All workers deployed successfully!"
