rm -rf amplify/.amplify
npx @aws-amplify/backend-cli sandbox --once


aws dynamodb update-table --table-name "UserProfile-kqnvzoietfge5kxsnconoa45yq-NONE" --region us-east-1 --attribute-definitions AttributeName=email,AttributeType=S --global-secondary-index-updates "[{\"Create\":{\"IndexName\":\"email-index\",\"KeySchema\":[{\"AttributeName\":\"email\",\"KeyType\":\"HASH\"}],\"Projection\":{\"ProjectionType\":\"ALL\"},\"ProvisionedThroughput\":{\"ReadCapacityUnits\":5,\"WriteCapacityUnits\":5}}}]"


amplify-fadev01-sathi-san-amplifyAuthauthenticatedU-JZloYpwdTFwg