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

        stage('Checkout') {
            steps {
                git branch: 'main',
                    credentialsId: 'github-cred',
                    url: 'https://github.com/sneharajmane1/EasyCRUD-Project.git'
            }
        }

        stage('Build') {
            steps {
                dir('backend') {
                    sh 'mvn clean package'
                }
            }

            post {
                success {
                    archiveArtifacts artifacts: 'backend/target/*.jar',
                                     fingerprint: true
                }
            }
        }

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

        stage('Quality Gate') {
            steps {
                timeout(time: 5, unit: 'MINUTES') {
                    waitForQualityGate abortPipeline: true
                }
            }
        }

        stage('Upload to S3') {
            steps {
                withAWS(
                    credentials: 'aws-access',
                    region: "${AWS_REGION}"
                ) {
                    dir('backend') {
                        sh '''
                            aws s3 cp target/*.jar ${S3_BUCKET}/
                        '''
                    }
                }
            }
        }

        stage('Docker Build') {
            steps {
                dir('backend') {
                    sh '''
                        docker build -t easycrud-backend:${BUILD_NUMBER} .
                        docker images
                    '''
                }
            }
        }

        stage('Trivy Image Scanning') {
            steps {
                sh '''
                    export TMPDIR=/var/tmp/trivy
                    export TMP=/var/tmp/trivy
                    export TEMP=/var/tmp/trivy

                    mkdir -p /var/tmp/trivy
                    chmod 777 /var/tmp/trivy

                    trivy image \
                        --scanners vuln \
                        --severity HIGH,CRITICAL \
                        --exit-code 0 \
                        --skip-version-check \
                        easycrud-backend:${BUILD_NUMBER}
                '''
            }
        }

        stage('Approval') {
            steps {
                timeout(time: 30, unit: 'MINUTES') {
                    input(
                        message: 'Approve deployment to Kubernetes?',
                        ok: 'Approve'
                    )
                }
            }
        }

        stage('Push to ECR') {
            steps {
                withAWS(
                    credentials: 'aws-access',
                    region: "${AWS_REGION}"
                ) {
                    sh '''
                        aws ecr-public get-login-password \
                            --region us-east-1 | \
                        docker login \
                            --username AWS \
                            --password-stdin public.ecr.aws

                        docker tag \
                            easycrud-backend:${BUILD_NUMBER} \
                            ${ECR_REPO}:${BUILD_NUMBER}

                        docker push \
                            ${ECR_REPO}:${BUILD_NUMBER}
                    '''
                }
            }
        }

        stage('Update Kubernetes Manifest') {
            steps {
                sh '''
                    sed -i \
                        "s|image:.*|image: ${ECR_REPO}:${BUILD_NUMBER}|" \
                        backend/backend-deployment.yaml

                    echo "Updated image:"
                    grep "image:" backend/backend-deployment.yaml
                '''
            }
        }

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

                        git add backend/backend-deployment.yaml

                        git diff --cached --quiet || \
                        git commit -m "Update backend image to ${BUILD_NUMBER}"

                        git push \
                            https://${GIT_USERNAME}:${GIT_PASSWORD}@github.com/sneharajmane1/EasyCRUD-Project.git \
                            HEAD:main
                    '''
                }
            }
        }

        stage('Update ArgoCD') {
            steps {
                withAWS(
                    credentials: 'aws-access',
                    region: "${AWS_REGION}"
                ) {
                    sh '''
                        aws eks update-kubeconfig \
                            --name ${CLUSTER_NAME} \
                            --region ${AWS_REGION}

                        echo "Kubernetes Nodes:"
                        kubectl get nodes

                        echo "ArgoCD Pods:"
                        kubectl get pods -n argocd

                        echo "Applying ArgoCD Application:"
                        kubectl apply \
                            -f argocd/backend-application.yaml

                        echo "ArgoCD Applications:"
                        kubectl get application -n argocd
                    '''
                }
            }
        }
    }

    post {

        success {
            echo """
==========================================
PIPELINE SUCCESSFUL
==========================================
Build Number : ${BUILD_NUMBER}
Docker Image : ${ECR_REPO}:${BUILD_NUMBER}
Cluster      : ${CLUSTER_NAME}
==========================================
"""
        }

        failure {
            echo """
==========================================
PIPELINE FAILED
==========================================
Please check the failed stage logs.
==========================================
"""
        }

        always {
            cleanWs()
        }
    }
}