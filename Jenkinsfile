pipeline {

    agent {
        label 'worker'
    }

    tools {
        maven 'Maven'
    }

    environment {
        AWS_REGION = 'us-west-2'

        ECR_REPO = 'public.ecr.aws/f9m3i3c8/backend-repo'

        CLUSTER_NAME = 'my-eks-cluster1'

        S3_BUCKET = 's3://sneha-jenkins'

        SONAR_PROJECT_KEY = 'student-management'
    }

    stages {

        // =====================================================
        // 1. CHECKOUT
        // =====================================================

        stage('Checkout') {
            steps {

                git(
                    branch: 'main',
                    credentialsId: 'github-cred',
                    url: 'https://github.com/sneharajmane1/EasyCRUD-Project.git'
                )

            }
        }


        // =====================================================
        // 2. MAVEN BUILD
        // =====================================================

        stage('Build') {
            steps {

                dir('backend') {

                    sh '''
                        mvn clean package
                    '''

                }
            }

            post {

                success {

                    archiveArtifacts(
                        artifacts: 'backend/target/*.jar',
                        fingerprint: true
                    )

                }
            }
        }


        // =====================================================
        // 3. SONARQUBE
        // =====================================================

        stage('SonarQube Analysis') {
            steps {

                dir('backend') {

                    withSonarQubeEnv('SonarQube') {

                        sh '''
                            mvn sonar:sonar \
                              -Dsonar.projectKey=${SONAR_PROJECT_KEY}
                        '''

                    }
                }
            }
        }


        // =====================================================
        // 4. QUALITY GATE
        // =====================================================

        stage('Quality Gate') {
            steps {

                timeout(
                    time: 5,
                    unit: 'MINUTES'
                ) {

                    waitForQualityGate(
                        abortPipeline: true
                    )

                }
            }
        }


        // =====================================================
        // 5. UPLOAD JAR TO S3
        // =====================================================

        stage('Upload to S3') {
            steps {

                withAWS(
                    credentials: 'aws-access',
                    region: "${AWS_REGION}"
                ) {

                    dir('backend') {

                        sh '''
                            aws s3 cp \
                            target/*.jar \
                            ${S3_BUCKET}/
                        '''

                    }
                }
            }
        }


        // =====================================================
        // 6. DOCKER BUILD
        // =====================================================

        stage('Docker Build') {
            steps {

                dir('backend') {

                    sh '''
                        docker build \
                        -t easycrud-backend:${BUILD_NUMBER} .

                        docker images
                    '''

                }
            }
        }


        // =====================================================
        // 7. TRIVY SCAN
        // =====================================================

        stage('Trivy Image Scan') {
    steps {
        sh '''
            echo "Preparing Trivy directories..."

            mkdir -p /home/ubuntu/trivy-cache
            mkdir -p /home/ubuntu/trivy-tmp

            export TRIVY_CACHE_DIR=/home/ubuntu/trivy-cache
            export TMPDIR=/home/ubuntu/trivy-tmp

            echo "Running Trivy scan..."

            trivy image \
              --scanners vuln \
              --severity HIGH,CRITICAL \
              --exit-code 0 \
              easycrud-backend:${BUILD_NUMBER}
        '''
    }
}

            }
        }


        // =====================================================
        // 8. APPROVAL
        // =====================================================

        stage('Approval') {
            steps {

                timeout(
                    time: 30,
                    unit: 'MINUTES'
                ) {

                    input(
                        message: 'Approve deployment to Kubernetes?',
                        ok: 'Approve'
                    )

                }
            }
        }


        // =====================================================
        // 9. PUSH IMAGE TO ECR PUBLIC
        // =====================================================

        stage('Push to ECR') {
            steps {

                withAWS(
                    credentials: 'aws-access',
                    region: "${AWS_REGION}"
                ) {

                    sh '''
                        echo "Logging in to Amazon ECR Public..."

                        aws ecr-public get-login-password \
                        --region us-east-1 | \
                        docker login \
                        --username AWS \
                        --password-stdin public.ecr.aws


                        echo "Tagging Docker image..."

                        docker tag \
                        easycrud-backend:${BUILD_NUMBER} \
                        ${ECR_REPO}:${BUILD_NUMBER}


                        echo "Pushing Docker image..."

                        docker push \
                        ${ECR_REPO}:${BUILD_NUMBER}
                    '''

                }
            }
        }


        // =====================================================
        // 10. UPDATE KUBERNETES MANIFEST
        // =====================================================

        stage('Update Kubernetes Manifest') {
            steps {

                sh '''
                    echo "Updating Kubernetes deployment image..."

                    sed -i \
                    "s|image:.*|image: ${ECR_REPO}:${BUILD_NUMBER}|" \
                    k8s/backend/backend-deployment.yaml

                    echo "Updated image:"

                    grep "image:" \
                    k8s/backend/backend-deployment.yaml
                '''

            }
        }


        // =====================================================
        // 11. COMMIT & PUSH MANIFEST TO GITHUB
        // =====================================================

        stage('Push Manifest to GitHub') {
            steps {

                withCredentials([
                    usernamePassword(
                        credentialsId: 'github-cred',
                        usernameVariable: 'GIT_USERNAME',
                        passwordVariable: 'GIT_PASSWORD'
                    )
                ]) {

                    sh '''
                        git config user.name "Sneha Rajmane"

                        git config user.email "sneharajmane1@gmail.com"


                        git add \
                        k8s/backend/backend-deployment.yaml


                        git commit \
                        -m "Update backend image to ${BUILD_NUMBER}" \
                        || echo "No changes to commit"


                        git push \
                        https://${GIT_USERNAME}:${GIT_PASSWORD}@github.com/sneharajmane1/EasyCRUD-Project.git \
                        HEAD:main
                    '''

                }
            }
        }


        // =====================================================
        // 12. ARGOCD / KUBERNETES UPDATE
        // =====================================================

        stage('Update ArgoCD') {
            steps {

                withAWS(
                    credentials: 'aws-access',
                    region: "${AWS_REGION}"
                ) {

                    sh '''
                        echo "Updating kubeconfig..."

                        aws eks update-kubeconfig \
                        --name ${CLUSTER_NAME} \
                        --region ${AWS_REGION}


                        echo "Checking cluster..."

                        kubectl get nodes


                        echo "Checking ArgoCD..."

                        kubectl get pods -n argocd


                        echo "Applying ArgoCD Application..."

                        kubectl apply \
                        -f argocd/backend-application.yaml


                        echo "ArgoCD Application status..."

                        kubectl get application \
                        -n argocd
                    '''

                }
            }
        }

    }


    // =====================================================
    // POST ACTIONS
    // =====================================================

    post {

        success {

            echo '''
            ==========================================
              PIPELINE SUCCESSFUL
            ==========================================
              Build Number : ${BUILD_NUMBER}
              Docker Image : ${ECR_REPO}:${BUILD_NUMBER}
              Cluster      : ${CLUSTER_NAME}
            ==========================================
            '''

        }

        failure {

            echo '''
            ==========================================
              PIPELINE FAILED
            ==========================================
              Please check the failed stage logs.
            ==========================================
            '''

        }

        always {

            cleanWs()

        }
    }
}